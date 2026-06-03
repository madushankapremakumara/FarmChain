import { useLanguage } from '../context/LanguageContext';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  text?: boolean;
}

export default function LoadingSpinner({ size = 'md', text }: LoadingSpinnerProps) {
  const { t } = useLanguage();
  
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  return (
    <div className="flex flex-col items-center justify-center py-8">
      <div
        className={`${sizeClasses[size]} border-4 border-primary border-t-transparent rounded-full animate-spin`}
      />
      {text && <p className="mt-4 text-gray-600 text-sm">{t('loading')}</p>}
    </div>
  );
}
