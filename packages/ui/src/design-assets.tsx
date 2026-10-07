/** All 100 supplied icons remain addressable without duplicating their bytes. */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
export const designAsset = (path: string) => `${base}/vianoor-design/${path}`;
export const suppliedIcon = (number: number) =>
  designAsset(`icons/icon_${String(number).padStart(3, '0')}.webp`);
export const suppliedPortrait = (number: number) =>
  designAsset(`portraits/person-${String(number).padStart(2, '0')}.webp`);
export function DesignAssetVariables() {
  return (
    <style>{`:root{${[1, 2, 6, 7, 8, 11, 12, 13, 15, 17, 20]
      .map(
        (n) =>
          `--v-pattern-${n}:url("${designAsset(`patterns/pattern-${String(n).padStart(2, '0')}.webp`)}");`,
      )
      .join('')}}`}</style>
  );
}
export function ArtworkIcon({ number, className = '' }: { number: number; className?: string }) {
  return (
    <img
      src={suppliedIcon(number)}
      className={`icon artwork-icon ${className}`}
      width={48}
      height={48}
      alt=""
      aria-hidden="true"
      loading="lazy"
    />
  );
}
