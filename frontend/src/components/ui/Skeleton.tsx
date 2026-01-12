/**
 * Skeleton - Loading placeholder components.
 */

interface SkeletonProps {
  className?: string;
  animate?: boolean;
}

/**
 * Base skeleton component.
 */
export function Skeleton({ className = '', animate = true }: SkeletonProps) {
  return (
    <div
      className={`bg-gray-200 dark:bg-gray-700 rounded ${
        animate ? 'animate-pulse' : ''
      } ${className}`}
    />
  );
}

/**
 * Text skeleton - simulates a line of text.
 */
export function SkeletonText({
  lines = 1,
  className = '',
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={`h-4 ${i === lines - 1 ? 'w-3/4' : 'w-full'}`}
        />
      ))}
    </div>
  );
}

/**
 * Avatar skeleton - circular placeholder.
 */
export function SkeletonAvatar({
  size = 'md',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };

  return (
    <Skeleton className={`rounded-full ${sizeClasses[size]} ${className}`} />
  );
}

/**
 * Card skeleton - simulates a content card.
 */
export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 ${className}`}
    >
      <div className="flex items-center space-x-3 rtl:space-x-reverse mb-4">
        <SkeletonAvatar size="md" />
        <div className="flex-1">
          <Skeleton className="h-4 w-1/2 mb-2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <SkeletonText lines={3} />
    </div>
  );
}

/**
 * Folder skeleton - simulates folder grid item.
 */
export function SkeletonFolder({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex flex-col items-center p-4 rounded-lg ${className}`}
    >
      <Skeleton className="w-16 h-16 rounded-lg mb-2" />
      <Skeleton className="h-4 w-20" />
    </div>
  );
}

/**
 * File list item skeleton.
 */
export function SkeletonFileItem({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center px-4 py-3 space-x-3 rtl:space-x-reverse ${className}`}
    >
      <Skeleton className="w-8 h-8 rounded" />
      <div className="flex-1">
        <Skeleton className="h-4 w-2/3 mb-1" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <Skeleton className="h-4 w-16" />
    </div>
  );
}

/**
 * Table row skeleton.
 */
export function SkeletonTableRow({
  columns = 4,
  className = '',
}: {
  columns?: number;
  className?: string;
}) {
  return (
    <tr className={className}>
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton className={`h-4 ${i === 0 ? 'w-3/4' : 'w-1/2'}`} />
        </td>
      ))}
    </tr>
  );
}

/**
 * Folder grid skeleton - shows multiple folder placeholders.
 */
export function SkeletonFolderGrid({
  count = 6,
  className = '',
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 ${className}`}
    >
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonFolder key={i} />
      ))}
    </div>
  );
}

/**
 * File list skeleton - shows multiple file item placeholders.
 */
export function SkeletonFileList({
  count = 5,
  className = '',
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div className={`divide-y divide-gray-200 dark:divide-gray-700 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonFileItem key={i} />
      ))}
    </div>
  );
}

/**
 * Search results skeleton.
 */
export function SkeletonSearchResults({
  count = 4,
  className = '',
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4"
        >
          <div className="flex items-start gap-3">
            <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <Skeleton className="h-5 w-2/3 mb-2" />
              <Skeleton className="h-3 w-1/2 mb-2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
