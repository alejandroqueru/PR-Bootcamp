import type { ComponentType, SVGProps } from "react";

type Props = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  className?: string;
  iconClassName?: string;
};

export function Tile({ icon: IconComponent, className = "h-12 w-12 rounded-2xl", iconClassName = "h-6 w-6" }: Props) {
  return (
    <span className={`glossy grid shrink-0 place-items-center text-white ${className}`}>
      <IconComponent className={iconClassName} />
    </span>
  );
}
