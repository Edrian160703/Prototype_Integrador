const MAX_VISIBLE_ID_LENGTH = 10;

export default function TableId({ id }: { id: string }) {
  const visibleId =
    id.length > MAX_VISIBLE_ID_LENGTH
      ? `${id.slice(0, MAX_VISIBLE_ID_LENGTH - 1)}…`
      : id;

  return (
    <span title={id} aria-label={id}>
      {visibleId}
    </span>
  );
}
