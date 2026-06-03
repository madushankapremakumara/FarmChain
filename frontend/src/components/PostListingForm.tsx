import { useState, FormEvent } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ListingService } from '../services/api';
import { CROP_LIST } from '../config/crops';
export interface PostListingFormData {
  crop_name: string;
  district: string;
  location_detail: string;
  quantity_kg: string;
  price_per_kg: string;
}

export interface PostListingFormProps {
  onSuccess?: (listing: any) => void;
  onCancel?: () => void;
  defaultValues?: Partial<PostListingFormData>;
  userId?: number;
  compact?: boolean; // For different layouts
}

export default function PostListingForm({
  onSuccess,
  onCancel,
  defaultValues = {},
  userId,
  compact = false
}: PostListingFormProps) {
  const { t } = useLanguage();
  const [formData, setFormData] = useState<PostListingFormData>({
    crop_name: '',
    district: defaultValues.district || '',
    location_detail: defaultValues.location_detail || '',
    quantity_kg: '',
    price_per_kg: '',
    ...defaultValues
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // (Removed unused crop search/filter state to satisfy TS checks)

  const handleChange = (field: keyof PostListingFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null); // Clear error on change
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.district) {
      setError('District is required.');
      return;
    }

    if (!formData.crop_name) {
      setError('Please select a crop.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        crop_name: formData.crop_name,
        district: formData.district,
        location_detail: formData.location_detail,
        quantity_kg: parseFloat(formData.quantity_kg),
        price_per_kg: formData.price_per_kg ? parseFloat(formData.price_per_kg) : null,
        status: 'active' as const,
        farmer: userId // Include farmer ID if needed by backend
      };

      const createdListing = await ListingService.createListing(payload);
      
      // Reset form
      setFormData({
        crop_name: '',
        district: defaultValues.district || '',
        location_detail: defaultValues.location_detail || '',
        quantity_kg: '',
        price_per_kg: '',
      });

      onSuccess?.(createdListing);
    } catch (err: any) {
      const msg = err.response?.data 
        ? JSON.stringify(err.response.data) 
        : 'Failed to post listing';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const containerClass = compact 
    ? 'bg-green-50 border border-green-200 rounded-lg p-4' 
    : 'card mb-6 bg-green-50 border border-green-200';

  return (
    <div className={containerClass}>
      {!compact && <h2 className="text-lg font-semibold mb-4">{t('postListing')}</h2>}
      
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className={`grid ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-4`}>
          {/* Crop Dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('cropType')} *
            </label>
            <select 
              className="input-field" 
              required
              value={formData.crop_name}
              onChange={(e) => handleChange('crop_name', e.target.value)}
              disabled={isSubmitting}
            >
              <option value="">Select Crop</option>
              {CROP_LIST.map(crop => (
                <option key={crop} value={crop}>{crop}</option>
              ))}
            </select>
          </div>

          {/* District */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              District *
            </label>
            <input 
              type="text" 
              className="input-field" 
              required
              value={formData.district}
              onChange={(e) => handleChange('district', e.target.value)}
              placeholder="e.g., Colombo"
              disabled={isSubmitting}
            />
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('quantity')} (kg) *
            </label>
            <input 
              type="number" 
              className="input-field" 
              min="0.01" 
              step="0.01"
              required 
              value={formData.quantity_kg}
              onChange={(e) => handleChange('quantity_kg', e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          {/* Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('yourPrice')} (LKR/kg)
            </label>
            <input 
              type="number" 
              className="input-field" 
              min="0" 
              step="0.01" 
              value={formData.price_per_kg}
              onChange={(e) => handleChange('price_per_kg', e.target.value)}
              placeholder="Optional"
              disabled={isSubmitting}
            />
          </div>

          {/* Location Detail */}
          <div className={compact ? '' : 'sm:col-span-2'}>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('location')} Detail *
            </label>
            <input 
              type="text" 
              className="input-field" 
              required
              value={formData.location_detail}
              onChange={(e) => handleChange('location_detail', e.target.value)}
              placeholder="City/Village (e.g., Kandy City)"
              disabled={isSubmitting}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          <button 
            type="submit" 
            className="btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : t('submit')}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="btn-outline"
              disabled={isSubmitting}
            >
              {t('cancel')}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}