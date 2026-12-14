import ClockIcon from "@/components/icons/ClockIcon";
import UsersIcon from "@/components/icons/UsersIcon";
import ChefHatIcon from "@/components/icons/ChefHatIcon";

type BadgeLayout = "compact" | "card";

type BaseBadgeProps = {
  label: string;
  layout?: BadgeLayout;
};

type CategoryBadgeProps = BaseBadgeProps & {
  variant: "category";
};

type MetaBadgeProps = BaseBadgeProps & {
  variant: "meta";
  icon: "clock" | "users" | "chef-hat";
};

type BadgeProps = CategoryBadgeProps | MetaBadgeProps;

const metaIcons = {
  clock: ClockIcon,
  users: UsersIcon,
  "chef-hat": ChefHatIcon,
};

const metaContext = {
  clock: "Time",
  users: "Servings",
  "chef-hat": "Difficulty",
};

const baseStyles = "inline-flex items-center gap-1.5 whitespace-nowrap";

const layoutStyles = {
  compact: {
    category: "p-1 text-sm leading-5 font-normal",
    meta: "p-1 text-sm leading-5 font-normal",
  },
  card: {
    category: "py-2 pr-5 pl-4 text-base leading-6 font-semibold",
    meta: "px-3 py-2 text-sm leading-5",
  },
};

export default function Badge(props: BadgeProps) {
  const layout = props.layout ?? "compact";
  const styles = layoutStyles[layout][props.variant];

  if (props.variant === "category") {
    return (
      <span
        className={`${baseStyles} ${styles} rounded-r-full bg-primary text-foreground`}
      >
        {props.label}
      </span>
    );
  }

  const Icon = metaIcons[props.icon];

  return (
    <span
      className={`${baseStyles} ${styles} rounded-full bg-secondary text-text`}
    >
      <Icon />
      <span className="sr-only">{metaContext[props.icon]}: </span>
      {props.label}
    </span>
  );
}
