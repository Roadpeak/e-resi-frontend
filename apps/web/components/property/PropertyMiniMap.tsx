/**
 * Where one home is, on a Google map. Google's embed needs no key and shows a
 * single place; the map of every home is HomesMap.
 */
export function PropertyMiniMap({ latitude, longitude, label, className }: {
  latitude: number; longitude: number; /** The home's name. */ label?: string; className?: string;
}) {
  return (
    <iframe title={label ? `Map of ${label}` : 'Map'} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
      src={`https://maps.google.com/maps?q=${latitude},${longitude}&z=15&output=embed`} className={className} style={{ border: 0 }} />
  );
}
