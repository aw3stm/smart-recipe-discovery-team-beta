import ClockIcon from "@/components/icons/ClockIcon";
import UsersIcon from "@/components/icons/UsersIcon";
import ChefHatIcon from "@/components/icons/ChefHatIcon";

type CategoryBadgeProps = {
  variant: "category";
  label: string;
};

type MetaBadgeProps = {
  variant: "meta";
  label: string;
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

const baseStyles =
  "inline-flex items-center gap-1 p-1 text-sm leading-5 font-normal";

export default function Badge(props: BadgeProps) {
  if (props.variant === "category") {
    return (
      <span
        className={`${baseStyles} rounded-r-full bg-primary text-foreground`}
      >
        {props.label}
      </span>
    );
  }

  const Icon = metaIcons[props.icon];

  return (
    <span className={`${baseStyles} rounded-full bg-secondary text-text`}>
      <Icon />
      <span className="sr-only">{metaContext[props.icon]}: </span>
      {props.label}
    </span>
  );
}
