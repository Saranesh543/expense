export interface UserSettings {
  user_id: string;
  monthly_budget: number | null;
  updated_at: string;
}

export class SettingsRepository {
  private userId: string;
  private storageKey: string;

  constructor(userId: string | null = null) {
    this.userId = userId || 'local_user';
    this.storageKey = `expense_settings_${this.userId}`;
  }

  getSettings(): UserSettings {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (data) {
        return JSON.parse(data) as UserSettings;
      }
    } catch (e) {
      console.warn('Failed to parse settings from localStorage', e);
    }
    
    return {
      user_id: this.userId,
      monthly_budget: null,
      updated_at: new Date().toISOString(),
    };
  }

  setMonthlyBudget(budget: number | null): void {
    const settings = this.getSettings();
    settings.monthly_budget = budget;
    settings.updated_at = new Date().toISOString();
    
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings to localStorage', e);
    }
  }
}
