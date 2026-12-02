import { AbacusIcon, HeartIcon, StarIcon } from '@animal-island/react-icons';

export default function BasicIconExample() {
  return (
    <div className="ex-row">
      <AbacusIcon size={64} />
      <HeartIcon size={64} color="#E76F51" />
      <StarIcon size={64} strokeWidth={5} />
    </div>
  );
}
