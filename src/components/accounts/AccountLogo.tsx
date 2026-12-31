import { ACCOUNT_TYPE_META } from "../../lib/accounts";
import type { AccountRecord } from "../../types/account";
import { ACCOUNT_ICONS } from "./accountIcons";
import InstitutionLogo from "./InstitutionLogo";

interface AccountLogoProps {
  account: AccountRecord;
  /** Size and corner classes. */
  className: string;
  iconSize: number;
}

/** The account's app icon, or its type's icon when there is no logo. */
export default function AccountLogo({
  account,
  className,
  iconSize,
}: AccountLogoProps) {
  const Icon = ACCOUNT_ICONS[account.account_type];

  return (
    <InstitutionLogo
      institution={account.institution}
      name={account.name}
      className={className}
      fallback={
        <div
          className={`flex shrink-0 items-center justify-center ${className} ${ACCOUNT_TYPE_META[account.account_type].badgeClass}`}
        >
          <Icon size={iconSize} />
        </div>
      }
    />
  );
}
