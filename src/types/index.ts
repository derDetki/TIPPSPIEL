export type AppLocale =
  | "de"
  | "en"
  | "es"
  | "it"
  | "fr"
  | "hr"
  | "bs"
  | "sr-Cyrl"
  | "tr";

export type NavItem = {
  href: string;
  labelKey:
    | "dashboard"
    | "matches"
    | "standings"
    | "bank"
    | "chat"
    | "rules"
    | "profile"
    | "groups";
};
