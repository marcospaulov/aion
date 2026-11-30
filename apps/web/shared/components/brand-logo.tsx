import Image from 'next/image';

export interface BrandLogoProps {
  size?: number;
  priority?: boolean;
  className?: string;
  alt?: string;
}

export function BrandLogo({
  size = 48,
  priority = false,
  className,
  alt = 'Aion logo',
}: BrandLogoProps) {
  return (
    <Image
      src="/brand/logo.png"
      alt={alt}
      width={size}
      height={size}
      priority={priority}
      className={className}
    />
  );
}
