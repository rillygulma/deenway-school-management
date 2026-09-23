
import Image from "next/image";
import Link from "next/link";

type SchoolLogoProps = {
  showName?: boolean;
  size?: number;
  href?: string;
};

export default function SchoolLogo({
  showName = true,
  size = 64,
  href = "/",
}: SchoolLogoProps) {
  const content = (
    <div className="flex items-center gap-3">
      <Image
        src="/images/deenway-logo.jpg"
        alt="Deenway Islamic School logo"
        width={size}
        height={size}
        className="rounded-full object-contain"
        priority
      />

      {showName && (
        <div className="leading-tight">
          <p className="text-base font-bold text-[#1b5e3f] sm:text-lg">
            Deenway Islamic School
          </p>
          <p className="text-xs text-slate-500">
            Birnin Kebbi, Kebbi State
          </p>
        </div>
      )}
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}