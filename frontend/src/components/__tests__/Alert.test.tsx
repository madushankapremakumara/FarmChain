import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Alert from '../Alert';
import { LanguageProvider } from '../../context/LanguageContext';

const renderWithProviders = (ui: React.ReactElement) => {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
};

describe('Alert Component', () => {
  it('renders success alert correctly', () => {
    renderWithProviders(<Alert type="success" message="Success message" />);
    expect(screen.getByText('Success message')).toBeInTheDocument();
    expect(screen.getByText('✓')).toBeInTheDocument();
  });

  it('renders error alert correctly', () => {
    renderWithProviders(<Alert type="error" message="Error message" />);
    expect(screen.getByText('Error message')).toBeInTheDocument();
    expect(screen.getByText('✕')).toBeInTheDocument();
  });

  it('renders warning alert correctly', () => {
    renderWithProviders(<Alert type="warning" message="Warning message" />);
    expect(screen.getByText('Warning message')).toBeInTheDocument();
    expect(screen.getByText('⚠')).toBeInTheDocument();
  });

  it('renders info alert correctly', () => {
    renderWithProviders(<Alert type="info" message="Info message" />);
    expect(screen.getByText('Info message')).toBeInTheDocument();
    expect(screen.getByText('ℹ')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    
    renderWithProviders(<Alert type="success" message="Test message" onClose={onClose} />);
    
    await user.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not render close button when onClose is not provided', () => {
    renderWithProviders(<Alert type="success" message="Test message" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
