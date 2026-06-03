import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import LoadingSpinner from '../LoadingSpinner';
import { LanguageProvider } from '../../context/LanguageContext';

const renderWithProviders = (ui: React.ReactElement) => {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
};

describe('LoadingSpinner Component', () => {
  it('renders spinner with default size', () => {
    renderWithProviders(<LoadingSpinner />);
    const spinner = screen.getByRole('status') || document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('renders small spinner', () => {
    renderWithProviders(<LoadingSpinner size="sm" />);
    const spinner = document.querySelector('.h-4');
    expect(spinner).toBeInTheDocument();
  });

  it('renders medium spinner', () => {
    renderWithProviders(<LoadingSpinner size="md" />);
    const spinner = document.querySelector('.h-8');
    expect(spinner).toBeInTheDocument();
  });

  it('renders large spinner', () => {
    renderWithProviders(<LoadingSpinner size="lg" />);
    const spinner = document.querySelector('.h-12');
    expect(spinner).toBeInTheDocument();
  });

  it('renders loading text when text prop is true', () => {
    renderWithProviders(<LoadingSpinner text={true} />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('does not render loading text when text prop is false', () => {
    renderWithProviders(<LoadingSpinner text={false} />);
    expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
  });
});
