export type LegalConfig = {
  name: string;
  address: string;
  email: string;
  phone: string;
  configured: boolean;
};

export function getLegalConfig(): LegalConfig {
  const name = process.env.LEGAL_OPERATOR_NAME?.trim() || "";
  const address = process.env.LEGAL_OPERATOR_ADDRESS?.trim() || "";
  const email =
    process.env.LEGAL_OPERATOR_EMAIL?.trim() ||
    process.env.CONTACT_TO_EMAIL?.trim() ||
    "";
  const phone = process.env.LEGAL_OPERATOR_PHONE?.trim() || "";

  return {
    name: name || "—",
    address: address || "—",
    email: email || "—",
    phone: phone || "—",
    configured: Boolean(name && address && email),
  };
}
