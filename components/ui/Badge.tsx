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

const baseStyles = "inline-flex items-center gap-1 text-sm leading-5";

const layoutStyles = {
  compact: {
    category: "p-1 font-normal",
    meta: "p-1 font-normal",
  },
  card: {
    category: "px-5 py-2 font-medium",
    meta: "flex-1 justify-center whitespace-nowrap px-1 py-2 font-medium sm:px-3",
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
