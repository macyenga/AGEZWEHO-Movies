import ScrollProgressBar from './ScrollProgressBar';

export default function WatchProgressBar({ label = 'Movie page reading and watch progress' }) {
  return (
    <ScrollProgressBar
      label={label}
      accent="gold"
      testId="watch-progress-bar"
      fillTestId="watch-progress-fill"
    />
  );
}
