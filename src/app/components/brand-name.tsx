type BrandNameProps = {
  tone?: "default" | "light";
};

export default function BrandName({ tone = "default" }: BrandNameProps) {
  return (
    <>
      <span className={tone === "light" ? "text-teal-100" : "text-teal-700"}>
        bakUna
      </span>
      <span className={tone === "light" ? "text-amber-300" : "text-amber-500"}>
        !
      </span>
    </>
  );
}
