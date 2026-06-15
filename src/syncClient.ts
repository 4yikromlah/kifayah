import { Citizen, DeathService, InventoryItem, FinancialTransaction, AppSettings, UserAccount, Announcement } from './types';

// Client-side API sync wrapper
export async function getCloudStatus(): Promise<{ connected: boolean; hasSettings?: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch('/api/status');
    if (!res.ok) return { connected: false };
    return await res.json();
  } catch (e) {
    return { connected: false };
  }
}

// Seed the database with local storage data
export async function seedDatabase(initialData: {
  citizens: Citizen[];
  deathServices: DeathService[];
  inventory: InventoryItem[];
  finances: FinancialTransaction[];
  settings: AppSettings;
  userAccounts: UserAccount[];
  announcements: Announcement[];
}) {
  const res = await fetch('/api/seed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initialData }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to seed database');
  }
  return await res.json();
}

// Pull all data from cloud
export async function pullCloudData(): Promise<{
  citizens: Citizen[];
  deathServices: DeathService[];
  inventory: InventoryItem[];
  finances: FinancialTransaction[];
  settings: AppSettings | null;
  userAccounts: UserAccount[];
  announcements: Announcement[];
} | null> {
  try {
    const res = await fetch('/api/sync-pull');
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.success) return null;
    return json;
  } catch (e) {
    return null;
  }
}

// Push helpers
export async function saveCloudCitizen(citizen: Citizen) {
  try {
    await fetch('/api/citizens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(citizen),
    });
  } catch (e) {
    console.error('Failed to sync citizen to cloud:', e);
  }
}

export async function deleteCloudCitizen(id: string) {
  try {
    await fetch(`/api/citizens/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.error('Failed to delete citizen from cloud:', e);
  }
}

export async function saveCloudService(service: DeathService) {
  try {
    await fetch('/api/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(service),
    });
  } catch (e) {
    console.error('Failed to sync service to cloud:', e);
  }
}

export async function deleteCloudService(id: string) {
  try {
    await fetch(`/api/services/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.error('Failed to delete service from cloud:', e);
  }
}

export async function saveCloudInventory(item: InventoryItem) {
  try {
    await fetch('/api/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
  } catch (e) {
    console.error('Failed to sync inventory to cloud:', e);
  }
}

export async function deleteCloudInventory(id: string) {
  try {
    await fetch(`/api/inventory/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.error('Failed to delete inventory item from cloud:', e);
  }
}

export async function saveCloudFinance(transaction: FinancialTransaction) {
  try {
    await fetch('/api/finances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transaction),
    });
  } catch (e) {
    console.error('Failed to sync financial transaction to cloud:', e);
  }
}

export async function deleteCloudFinance(id: string) {
  try {
    await fetch(`/api/finances/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.error('Failed to delete transaction from cloud:', e);
  }
}

export async function saveCloudSettings(sets: AppSettings) {
  try {
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sets),
    });
  } catch (e) {
    console.error('Failed to sync settings to cloud:', e);
  }
}

export async function saveCloudAccount(acc: UserAccount) {
  try {
    await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(acc),
    });
  } catch (e) {
    console.error('Failed to sync account to cloud:', e);
  }
}

export async function deleteCloudAccount(id: string) {
  try {
    await fetch(`/api/accounts/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.error('Failed to delete account from cloud:', e);
  }
}

export async function saveCloudAnnouncement(ann: Announcement) {
  try {
    await fetch('/api/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ann),
    });
  } catch (e) {
    console.error('Failed to sync announcement to cloud:', e);
  }
}

export async function deleteCloudAnnouncement(id: string) {
  try {
    await fetch(`/api/announcements/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.error('Failed to delete announcement from cloud:', e);
  }
}
