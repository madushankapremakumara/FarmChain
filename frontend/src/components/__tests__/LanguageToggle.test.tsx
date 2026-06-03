import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LanguageToggle from '../LanguageToggle';
import { LanguageProvider } from '../../context/LanguageContext';

const renderWithProviders = (ui: React.ReactElement) => {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
};

describe('LanguageToggle Component', () => {
  it('renders language toggle dropdown', () => {
    renderWithProviders(<LanguageToggle />);
    const select = screen.getByRole('combobox', { name: /select language/i });
    expect(select).toBeInTheDocument();
  });

  it('shows all language options', () => {
    renderWithProviders(<LanguageToggle />);
    const select = screen.getByRole('combobox', { name: /select language/i });
    
    expect(select).toHaveValue('en');
    expect(screen.getByText('🇬🇧 English')).toBeInTheDocument();
    expect(screen.getByText('🇱🇰 සිංහල')).toBeInTheDocument();
    expect(screen.getByText('🇮🇳 தமிழ்')).toBeInTheDocument();
  });

  it('changes language when option is selected', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LanguageToggle />);
    
    const select = screen.getByRole('combobox', { name: /select language/i });
    await user.selectOptions(select, 'si');
    
    expect(select).toHaveValue('si');
  });

  it('applies custom className when provided', () => {
    renderWithProviders(<LanguageToggle className="custom-class" />);
    const container = document.querySelector('.custom-class');
    expect(container).toBeInTheDocument();
  });
});
