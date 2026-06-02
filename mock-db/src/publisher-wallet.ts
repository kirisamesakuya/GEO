import { newId, query } from './db.js'
import { mapUser } from './mappers.js'

export interface PublisherBrandBalanceRow {
  brandId: string
  brandName: string
  status: 'active' | 'archived'
  projectCount: number
  totalBudget: number
  frozenBudget: number
  availableBudget: number
}

export interface PublisherWalletPayload {
  walletBalance: number
  projectTotalBudget: number
  projectFrozenBudget: number
  projectAvailableBudget: number
  accountTotalAvailable: number
  brands: PublisherBrandBalanceRow[]
  ledger: Array<{
    id: string
    type: string
    amount: number
    balanceAfter: number
    remark: string
    createdAt: string
  }>
}

export async function ensurePublisherWalletTables() {
  await query(`
    CREATE TABLE IF NOT EXISTS publisher_wallets (
      user_id VARCHAR(32) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      balance NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await query(`
    CREATE TABLE IF NOT EXISTS publisher_wallet_ledger (
      id VARCHAR(32) PRIMARY KEY,
      user_id VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(20) NOT NULL CHECK (type IN ('recharge', 'allocate', 'refund', 'sync')),
      amount NUMERIC(12, 2) NOT NULL,
      balance_after NUMERIC(12, 2) NOT NULL,
      remark TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
}

export async function ensurePublisherWallet(userId: string, seedBalance?: number) {
  await ensurePublisherWalletTables()
  const existing = await query(`SELECT user_id FROM publisher_wallets WHERE user_id = $1`, [userId])
  if (!existing.rows[0]) {
    const balance = seedBalance ?? 0
    await query(`INSERT INTO publisher_wallets (user_id, balance) VALUES ($1, $2)`, [userId, balance])
    if (balance > 0) {
      await query(
        `INSERT INTO publisher_wallet_ledger (id, user_id, type, amount, balance_after, remark)
         VALUES ($1, $2, 'sync', $3, $3, $4)`,
        [newId('wl'), userId, balance, '账户初始余额'],
      )
    }
  }
}

export async function seedPublisherWalletsIfEmpty() {
  await ensurePublisherWalletTables()
  const cnt = await query(`SELECT COUNT(*)::int AS c FROM publisher_wallets`)
  if (Number(cnt.rows[0].c) > 0) return
  await ensurePublisherWallet('u1', 7680)
}

export async function loadPublisherWallet(userId: string): Promise<PublisherWalletPayload> {
  await ensurePublisherWallet(userId)
  const w = await query(`SELECT balance FROM publisher_wallets WHERE user_id = $1`, [userId])
  const walletBalance = Number(w.rows[0]?.balance ?? 0)

  const brandRows = await query(
    `SELECT b.id, b.name, b.status,
            COUNT(p.id)::int AS project_count,
            COALESCE(SUM(p.total_budget), 0) AS total_budget,
            COALESCE(SUM(p.frozen_budget), 0) AS frozen_budget,
            COALESCE(SUM(p.available_budget), 0) AS available_budget
     FROM brands b
     LEFT JOIN projects p ON p.brand_id = b.id
     WHERE b.publisher_id = $1
     GROUP BY b.id, b.name, b.status
     ORDER BY b.status DESC, b.name`,
    [userId],
  )

  const brands: PublisherBrandBalanceRow[] = brandRows.rows.map((r) => ({
    brandId: r.id,
    brandName: r.name,
    status: r.status,
    projectCount: Number(r.project_count),
    totalBudget: Number(r.total_budget),
    frozenBudget: Number(r.frozen_budget),
    availableBudget: Number(r.available_budget),
  }))

  const projectTotalBudget = brands.reduce((s, b) => s + b.totalBudget, 0)
  const projectFrozenBudget = brands.reduce((s, b) => s + b.frozenBudget, 0)
  const projectAvailableBudget = brands.reduce((s, b) => s + b.availableBudget, 0)

  const led = await query(
    `SELECT * FROM publisher_wallet_ledger WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30`,
    [userId],
  )
  const ledger = led.rows.map((r) => ({
    id: r.id,
    type: r.type,
    amount: Number(r.amount),
    balanceAfter: Number(r.balance_after),
    remark: r.remark,
    createdAt: r.created_at,
  }))

  return {
    walletBalance,
    projectTotalBudget,
    projectFrozenBudget,
    projectAvailableBudget,
    accountTotalAvailable: walletBalance + projectAvailableBudget,
    brands,
    ledger,
  }
}

export async function mockWalletRecharge(userId: string, amount: number) {
  await ensurePublisherWallet(userId)
  const add = Math.max(0, Number(amount) || 0)
  if (add <= 0) throw new Error('充值金额须大于 0')
  await query(
    `UPDATE publisher_wallets SET balance = balance + $2, updated_at = NOW() WHERE user_id = $1`,
    [userId, add],
  )
  const bal = (
    await query(`SELECT balance FROM publisher_wallets WHERE user_id = $1`, [userId])
  ).rows[0].balance
  await query(
    `INSERT INTO publisher_wallet_ledger (id, user_id, type, amount, balance_after, remark)
     VALUES ($1, $2, 'recharge', $3, $4, $5)`,
    [newId('wl'), userId, add, bal, `演示充值到账 ¥${add}`],
  )
  return Number(bal)
}

async function ensureComputeAccount(userId: string) {
  await query(
    `INSERT INTO compute_accounts (user_id, balance) VALUES ($1, 0) ON CONFLICT (user_id) DO NOTHING`,
    [userId],
  )
}

export async function loadAllPublisherAccounts() {
  await seedPublisherWalletsIfEmpty()
  const pubs = await query(`SELECT * FROM users WHERE role = 'publisher' ORDER BY display_name`)
  const accounts = []
  for (const row of pubs.rows) {
    const uid = row.id as string
    const wallet = await loadPublisherWallet(uid)
    await ensureComputeAccount(uid)
    const compute = await query(`SELECT balance FROM compute_accounts WHERE user_id = $1`, [uid])
    const projectCount = wallet.brands.reduce((s, b) => s + b.projectCount, 0)
    accounts.push({
      user: mapUser(row),
      walletBalance: wallet.walletBalance,
      computeBalance: Number(compute.rows[0]?.balance ?? 0),
      brandCount: wallet.brands.length,
      projectCount,
      projectTotalBudget: wallet.projectTotalBudget,
      projectFrozenBudget: wallet.projectFrozenBudget,
      projectAvailableBudget: wallet.projectAvailableBudget,
      accountTotalAvailable: wallet.accountTotalAvailable,
      brands: wallet.brands,
    })
  }
  return accounts
}
