import { AbacusIcon, HeartIcon, StarIcon } from '@animal-island/solid-icons';

export default function BasicIconExample() {
  return (
    <div class="ex-row">
      <AbacusIcon size={64} />
      <HeartIcon size={64} color="#E76F51" />
      <StarIcon size={64} strokeWidth={5} />
    </div>
  );
}
