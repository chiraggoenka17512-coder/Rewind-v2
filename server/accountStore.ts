import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface AccountUser {
  id: string;
  name: string;
  email: string;
  plan: string;
  provider: 'email' | 'github' | 'google';
  createdAt: number;
}

export interface LinkedDevice {
  id: string;
  clientKey: string;
  clientLabel: string;
  machineName: string;
  deviceCode: string;
  linkedAt: number;
  linkedLabel: string;
  permissions: string[];
}

interface StoredUserRecord extends AccountUser {
  passwordHash?: string;
}

interface AccountStoreDisk {
  users: StoredUserRecord[];
  activeUserId: string | null;
  devices: LinkedDevice[];
}

const DATA_FILE = path.resolve(process.cwd(), 'rewind-data', 'account-state.json');

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function createDefaultState(): AccountStoreDisk {
  const now = Date.now();
  const defaultUser: StoredUserRecord = {
    id: 'usr_default_dev',
    name: 'Alex Rivera',
    email: 'alex@rewind.dev',
    plan: 'Developer Free',
    provider: 'github',
    createdAt: now - 86_400_000 * 7,
  };
  return {
    users: [defaultUser],
    activeUserId: defaultUser.id,
    devices: [
      {
        id: 'dev_claude_01',
        clientKey: 'claude-code',
        clientLabel: 'Claude Code',
        machineName: 'Workstation-Laptop',
        deviceCode: 'RW-7310',
        linkedAt: now - 120_000,
        linkedLabel: 'Linked 2m ago',
        permissions: [
          'Read tool calls',
          'Create local backups',
          'Run Ghost Sandbox checks',
        ],
      },
      {
        id: 'dev_antigravity_02',
        clientKey: 'antigravity',
        clientLabel: 'Antigravity IDE',
        machineName: 'MacBook-Pro-M4',
        deviceCode: 'RW-6104',
        linkedAt: now - 86_400_000,
        linkedLabel: 'Linked yesterday',
        permissions: [
          'Read tool calls',
          'Create local backups',
          'Run Ghost Sandbox checks',
        ],
      },
    ],
  };
}

export class AccountStore {
  private state: AccountStoreDisk;

  constructor() {
    this.state = this.load();
  }

  private load(): AccountStoreDisk {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as Partial<AccountStoreDisk>;
        if (Array.isArray(parsed.users) && Array.isArray(parsed.devices)) {
          return {
            users: parsed.users,
            activeUserId: typeof parsed.activeUserId === 'string' ? parsed.activeUserId : null,
            devices: parsed.devices,
          };
        }
      }
    } catch {
      // Fall back to default state on parse error
    }
    const initial = createDefaultState();
    this.save(initial);
    return initial;
  }

  private save(nextState: AccountStoreDisk = this.state) {
    try {
      const dir = path.dirname(DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(nextState, null, 2), 'utf8');
    } catch {
      // Non-fatal in read-only filesystem environments
    }
  }

  private toPublicUser(u: StoredUserRecord | undefined): AccountUser | null {
    if (!u) return null;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      plan: u.plan,
      provider: u.provider,
      createdAt: u.createdAt,
    };
  }

  getSession() {
    const user = this.state.activeUserId
      ? this.state.users.find((u) => u.id === this.state.activeUserId)
      : undefined;
    return {
      user: this.toPublicUser(user),
      devices: this.state.devices,
    };
  }

  signInEmail(emailRaw: string, password: string) {
    const email = emailRaw.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new Error('Enter a valid email address.');
    }
    if (!password || password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }

    let existing = this.state.users.find((u) => u.email === email);
    if (existing) {
      if (existing.passwordHash && !verifyPassword(password, existing.passwordHash)) {
        throw new Error('Incorrect password for this account.');
      }
    } else {
      const inferredName = email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      existing = {
        id: `usr_${crypto.randomBytes(5).toString('hex')}`,
        name: inferredName || 'Developer',
        email,
        plan: 'Developer Free',
        provider: 'email',
        passwordHash: hashPassword(password),
        createdAt: Date.now(),
      };
      this.state.users.push(existing);
    }

    this.state.activeUserId = existing.id;
    this.save();
    return this.getSession();
  }

  signUpEmail(nameRaw: string, emailRaw: string, password: string) {
    const name = nameRaw.trim() || 'Developer';
    const email = emailRaw.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new Error('Enter a valid email address.');
    }
    if (!password || password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }

    const existing = this.state.users.find((u) => u.email === email);
    if (existing) {
      existing.name = name;
      existing.passwordHash = hashPassword(password);
      this.state.activeUserId = existing.id;
    } else {
      const created: StoredUserRecord = {
        id: `usr_${crypto.randomBytes(5).toString('hex')}`,
        name,
        email,
        plan: 'Developer Free',
        provider: 'email',
        passwordHash: hashPassword(password),
        createdAt: Date.now(),
      };
      this.state.users.push(created);
      this.state.activeUserId = created.id;
    }
    this.save();
    return this.getSession();
  }

  signInProvider(provider: 'github' | 'google') {
    const email = provider === 'github' ? 'alex@github.dev' : 'alex@workspace.dev';
    const name = provider === 'github' ? 'Alex Rivera' : 'Alex Rivera';
    let user = this.state.users.find((u) => u.provider === provider);
    if (!user) {
      user = {
        id: `usr_${provider}_${crypto.randomBytes(4).toString('hex')}`,
        name,
        email,
        plan: 'Developer Free',
        provider,
        createdAt: Date.now(),
      };
      this.state.users.push(user);
    }
    this.state.activeUserId = user.id;
    this.save();
    return this.getSession();
  }

  signOut() {
    this.state.activeUserId = null;
    this.save();
    return this.getSession();
  }

  authorizeDevice(params: {
    clientKey: string;
    clientLabel: string;
    machineName: string;
    deviceCode: string;
  }) {
    const code = params.deviceCode.trim().toUpperCase() || 'RW-8492';
    const existingIdx = this.state.devices.findIndex((d) => d.deviceCode === code);
    const device: LinkedDevice = {
      id: `dev_${crypto.randomBytes(4).toString('hex')}`,
      clientKey: params.clientKey.trim() || 'claude-code',
      clientLabel: params.clientLabel.trim() || 'Claude Code',
      machineName: params.machineName.trim() || 'Windows-Laptop',
      deviceCode: code,
      linkedAt: Date.now(),
      linkedLabel: 'Linked just now',
      permissions: [
        'Read tool calls',
        'Create local backups',
        'Run Ghost Sandbox checks',
      ],
    };

    if (existingIdx >= 0) {
      this.state.devices[existingIdx] = device;
    } else {
      this.state.devices.unshift(device);
    }
    this.save();
    return { device, ...this.getSession() };
  }

  revokeDevice(deviceId: string) {
    this.state.devices = this.state.devices.filter((d) => d.id !== deviceId);
    this.save();
    return this.getSession();
  }
}
