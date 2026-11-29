export function isAdminUser(user: { email: string; emailVerified: boolean }) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return Boolean(adminEmail && user.emailVerified && user.email.toLowerCase() === adminEmail)
}
