import Image from "next/image";

type BrandLogoProps = {
  className: string;
};

export default function BrandLogo({ className }: BrandLogoProps) {
  return (
    <Image
      src="/bakuna-logo.png"
      alt="bakUna!"
      width={768}
      height={267}
      loading="eager"
      className={className}
    />
  );
}
