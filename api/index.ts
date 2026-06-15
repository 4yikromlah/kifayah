import express from 'express';
import { getDb, dbEnabled } from '../src/db/index';
import { citizens, deathServices, inventory, finances, appSettings, userAccounts, announcements } from '../src/db/schema';
import { eq } from 'drizzle-orm';

const app = express();
app.use(express.json({ limit: '10mb' }));

// Helper to standardise responses and handle errors gracefully
const executeWithDb = async (res: express.Response, callback: (db: any) => Promise<any>) => {
  if (!dbEnabled) {
    return res.status(503).json({ 
      success: false, 
      error: 'DATABASE_URL is not configured in environment variables.' 
    });
  }
  try {
    const db = getDb();
    const result = await callback(db);
    return res.json({ success: true, ...result });
  } catch (error: any) {
    console.error('Database Operation Error:', error);
    return res.status(500).json({ 
      success: false, 
      error: error.message || 'An error occurred during database access.' 
    });
  }
};

// 1. Status / Health Check
app.get('/api/status', async (req, res) => {
  if (!dbEnabled) {
    return res.json({ 
      connected: false, 
      message: 'DATABASE_URL is not set. Application is running in client-side LocalStorage mode.' 
    });
  }
  try {
    const db = getDb();
    // Test connection with a simple query of settings
    const sample = await db.select().from(appSettings).limit(1);
    return res.json({ 
      connected: true, 
      message: 'Sistem terhubung ke Neon PostgreSQL!',
      hasSettings: sample.length > 0
    });
  } catch (error: any) {
    return res.json({ 
      connected: false, 
      error: error.message,
      message: 'DATABASE_URL is set but connection/tables are missing. Please run migrations.' 
    });
  }
});

// 2. Clear & Seed Database with initial mock data
app.post('/api/seed', async (req, res) => {
  return executeWithDb(res, async (db) => {
    const { initialData } = req.body;
    if (!initialData) {
      return { msg: 'No seed data provided.' };
    }

    // Seed App Settings if empty
    if (initialData.settings) {
      await db.delete(appSettings);
      await db.insert(appSettings).values({
        id: 1,
        ketuaName: initialData.settings.ketuaName,
        sekretarisName: initialData.settings.sekretarisName,
        bendahara1Name: initialData.settings.bendahara1Name,
        bendahara2Name: initialData.settings.bendahara2Name,
        rateWeekly: initialData.settings.rateWeekly,
        rateMonthly: initialData.settings.rateMonthly,
        rateYearly: initialData.settings.rateYearly,
        rateDeath: initialData.settings.rateDeath,
      });
    }

    // Seed Citizens
    if (initialData.citizens && initialData.citizens.length > 0) {
      await db.delete(citizens);
      for (const c of initialData.citizens) {
        await db.insert(citizens).values({
          id: c.id,
          name: c.name,
          nik: c.nik,
          birthDate: c.birthDate || '',
          gender: c.gender || 'Laki-laki',
          phone: c.phone || '',
          address: c.address || '',
          status: c.status || 'Aktif',
          isYearlyPaid: !!c.isYearlyPaid,
          familyMembers: c.familyMembers || [],
          createdAt: c.createdAt || new Date().toISOString().split('T')[0],
        });
      }
    }

    // Seed User Accounts
    if (initialData.userAccounts && initialData.userAccounts.length > 0) {
      await db.delete(userAccounts);
      for (const u of initialData.userAccounts) {
        await db.insert(userAccounts).values({
          id: u.id,
          name: u.name,
          username: u.username,
          password: u.password,
          role: u.role,
          linkedCitizenId: u.linkedCitizenId || null,
          createdAt: u.createdAt || new Date().toISOString().split('T')[0],
        });
      }
    }

    // Seed Finances
    if (initialData.finances && initialData.finances.length > 0) {
      await db.delete(finances);
      for (const f of initialData.finances) {
        await db.insert(finances).values({
          id: f.id,
          type: f.type,
          category: f.category,
          amount: f.amount,
          date: f.date,
          description: f.description,
          citizenId: f.citizenId || null,
          citizenName: f.citizenName || null,
          recordedBy: f.recordedBy || null,
          createdAt: f.createdAt || new Date().toISOString().split('T')[0],
        });
      }
    }

    // Seed Death Services
    if (initialData.deathServices && initialData.deathServices.length > 0) {
      await db.delete(deathServices);
      for (const d of initialData.deathServices) {
        await db.insert(deathServices).values({
          id: d.id,
          citizenId: d.citizenId || null,
          citizenName: d.citizenName,
          deathDate: d.deathDate,
          funeralDate: d.funeralDate,
          funeralLocation: d.funeralLocation,
          claimStatus: d.claimStatus,
          claimAmount: d.claimAmount,
          notes: d.notes || '',
          createdAt: d.createdAt || new Date().toISOString().split('T')[0],
        });
      }
    }

    // Seed Inventory Table
    if (initialData.inventory && initialData.inventory.length > 0) {
      await db.delete(inventory);
      for (const i of initialData.inventory) {
        await db.insert(inventory).values({
          id: i.id,
          name: i.name,
          totalQty: i.totalQty,
          goodQty: i.goodQty,
          borrowedQty: i.borrowedQty,
          location: i.location,
          condition: i.condition,
          createdAt: i.createdAt || new Date().toISOString().split('T')[0],
        });
      }
    }

    // Seed Announcements Table
    if (initialData.announcements && initialData.announcements.length > 0) {
      await db.delete(announcements);
      for (const a of initialData.announcements) {
        await db.insert(announcements).values({
          id: a.id,
          title: a.title,
          content: a.content,
          date: a.date,
          category: a.category,
          authorName: a.authorName,
          isPin: !!a.isPin,
          createdAt: a.createdAt || new Date().toISOString().split('T')[0],
        });
      }
    }

    return { message: 'Database seeded successfully with initial data' };
  });
});

// 3. Bulk Pull (Load entire state from database)
app.get('/api/sync-pull', async (req, res) => {
  return executeWithDb(res, async (db) => {
    const dbCitizens = await db.select().from(citizens);
    const dbServices = await db.select().from(deathServices);
    const dbInventory = await db.select().from(inventory);
    const dbFinances = await db.select().from(finances);
    const dbSettings = await db.select().from(appSettings).limit(1);
    const dbAccounts = await db.select().from(userAccounts);
    const dbAnnouncements = await db.select().from(announcements);

    const mappedSettings = dbSettings.length > 0 ? {
      ketuaName: dbSettings[0].ketuaName,
      sekretarisName: dbSettings[0].sekretarisName,
      bendahara1Name: dbSettings[0].bendahara1Name,
      bendahara2Name: dbSettings[0].bendahara2Name,
      rateWeekly: dbSettings[0].rateWeekly,
      rateMonthly: dbSettings[0].rateMonthly,
      rateYearly: dbSettings[0].rateYearly,
      rateDeath: dbSettings[0].rateDeath,
    } : null;

    return {
      citizens: dbCitizens,
      deathServices: dbServices,
      inventory: dbInventory,
      finances: dbFinances,
      settings: mappedSettings,
      userAccounts: dbAccounts,
      announcements: dbAnnouncements,
    };
  });
});

// 4. Citizens API Routes
app.get('/api/citizens', (req, res) => {
  return executeWithDb(res, async (db) => {
    const list = await db.select().from(citizens);
    return { data: list };
  });
});

app.post('/api/citizens', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id, name, nik, birthDate, gender, phone, address, status, isYearlyPaid, familyMembers, createdAt } = req.body;
    
    // Check if duplicate ID exists to perform a replace/onConflict style block
    const existing = await db.select().from(citizens).where(eq(citizens.id, id)).limit(1);
    const payload = { id, name, nik, birthDate, gender, phone, address, status, isYearlyPaid, familyMembers, createdAt };

    if (existing.length > 0) {
      await db.update(citizens).set(payload).where(eq(citizens.id, id));
      return { message: 'Citizen updated', id };
    } else {
      await db.insert(citizens).values(payload);
      return { message: 'Citizen inserted', id };
    }
  });
});

app.delete('/api/citizens/:id', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id } = req.params;
    await db.delete(citizens).where(eq(citizens.id, id));
    return { message: 'Citizen deleted', id };
  });
});

// 5. Death Services API Routes
app.get('/api/services', (req, res) => {
  return executeWithDb(res, async (db) => {
    const list = await db.select().from(deathServices);
    return { data: list };
  });
});

app.post('/api/services', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id, citizenId, citizenName, deathDate, funeralDate, funeralLocation, claimStatus, claimAmount, notes, createdAt } = req.body;
    const existing = await db.select().from(deathServices).where(eq(deathServices.id, id)).limit(1);
    const payload = { id, citizenId, citizenName, deathDate, funeralDate, funeralLocation, claimStatus, claimAmount, notes, createdAt };

    if (existing.length > 0) {
      await db.update(deathServices).set(payload).where(eq(deathServices.id, id));
      return { message: 'Service record updated', id };
    } else {
      await db.insert(deathServices).values(payload);
      return { message: 'Service record created', id };
    }
  });
});

app.delete('/api/services/:id', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id } = req.params;
    await db.delete(deathServices).where(eq(deathServices.id, id));
    return { message: 'Service record deleted', id };
  });
});

// 6. Inventory API Routes
app.get('/api/inventory', (req, res) => {
  return executeWithDb(res, async (db) => {
    const list = await db.select().from(inventory);
    return { data: list };
  });
});

app.post('/api/inventory', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id, name, totalQty, goodQty, borrowedQty, location, condition, createdAt } = req.body;
    const existing = await db.select().from(inventory).where(eq(inventory.id, id)).limit(1);
    const payload = { id, name, totalQty, goodQty, borrowedQty, location, condition, createdAt };

    if (existing.length > 0) {
      await db.update(inventory).set(payload).where(eq(inventory.id, id));
      return { message: 'Inventory item updated', id };
    } else {
      await db.insert(inventory).values(payload);
      return { message: 'Inventory item inserted', id };
    }
  });
});

app.delete('/api/inventory/:id', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id } = req.params;
    await db.delete(inventory).where(eq(inventory.id, id));
    return { message: 'Inventory item deleted', id };
  });
});

// 7. Finances API Routes
app.get('/api/finances', (req, res) => {
  return executeWithDb(res, async (db) => {
    const list = await db.select().from(finances);
    return { data: list };
  });
});

app.post('/api/finances', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id, type, category, amount, date, description, citizenId, citizenName, recordedBy, createdAt } = req.body;
    const existing = await db.select().from(finances).where(eq(finances.id, id)).limit(1);
    const payload = { id, type, category, amount, date, description, citizenId, citizenName, recordedBy, createdAt };

    if (existing.length > 0) {
      await db.update(finances).set(payload).where(eq(finances.id, id));
      return { message: 'Transaction updated', id };
    } else {
      await db.insert(finances).values(payload);
      return { message: 'Transaction recorded', id };
    }
  });
});

app.delete('/api/finances/:id', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id } = req.params;
    await db.delete(finances).where(eq(finances.id, id));
    return { message: 'Transaction deleted', id };
  });
});

// 8. Settings API Routes
app.get('/api/settings', (req, res) => {
  return executeWithDb(res, async (db) => {
    const list = await db.select().from(appSettings).limit(1);
    return { data: list[0] || null };
  });
});

app.post('/api/settings', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { ketuaName, sekretarisName, bendahara1Name, bendahara2Name, rateWeekly, rateMonthly, rateYearly, rateDeath } = req.body;
    const existing = await db.select().from(appSettings).limit(1);
    const payload = { id: 1, ketuaName, sekretarisName, bendahara1Name, bendahara2Name, rateWeekly, rateMonthly, rateYearly, rateDeath };

    if (existing.length > 0) {
      await db.update(appSettings).set(payload).where(eq(appSettings.id, 1));
      return { message: 'Settings updated' };
    } else {
      await db.insert(appSettings).values(payload);
      return { message: 'Settings initialized' };
    }
  });
});

// 9. Accounts API Routes
app.get('/api/accounts', (req, res) => {
  return executeWithDb(res, async (db) => {
    const list = await db.select().from(userAccounts);
    return { data: list };
  });
});

app.post('/api/accounts', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id, name, username, password, role, linkedCitizenId, createdAt } = req.body;
    const existing = await db.select().from(userAccounts).where(eq(userAccounts.id, id)).limit(1);
    const payload = { id, name, username, password, role, linkedCitizenId, createdAt };

    if (existing.length > 0) {
      await db.update(userAccounts).set(payload).where(eq(userAccounts.id, id));
      return { message: 'Account updated', id };
    } else {
      await db.insert(userAccounts).values(payload);
      return { message: 'Account created', id };
    }
  });
});

app.delete('/api/accounts/:id', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id } = req.params;
    await db.delete(userAccounts).where(eq(userAccounts.id, id));
    return { message: 'Account deleted', id };
  });
});

// 10. Announcements API Routes
app.get('/api/announcements', (req, res) => {
  return executeWithDb(res, async (db) => {
    const list = await db.select().from(announcements);
    return { data: list };
  });
});

app.post('/api/announcements', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id, title, content, date, category, authorName, isPin, createdAt } = req.body;
    const existing = await db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
    const payload = { id, title, content, date, category, authorName, isPin: !!isPin, createdAt };

    if (existing.length > 0) {
      await db.update(announcements).set(payload).where(eq(announcements.id, id));
      return { message: 'Announcement updated', id };
    } else {
      await db.insert(announcements).values(payload);
      return { message: 'Announcement inserted', id };
    }
  });
});

app.delete('/api/announcements/:id', (req, res) => {
  return executeWithDb(res, async (db) => {
    const { id } = req.params;
    await db.delete(announcements).where(eq(announcements.id, id));
    return { message: 'Announcement deleted', id };
  });
});

export default app;
