import { Match, UserProfile } from '../types/cricket';

export interface PublicPlayer {
  id: string;
  name: string;
  role: 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKET_KEEPER';
  battingStyle: string;
  bowlingStyle: string;
  isVerified: boolean;
  matchesPlayed: number;
  totalRuns: number;
  totalWickets: number;
}

export interface UserStatsResponse {
  totalUsers: number;
  maxCapacity: number;
  slotsRemaining: number;
}

const API_BASE = '/api';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errMessage = `HTTP error ${res.status}`;
    try {
      const data = await res.json();
      if (data.error) errMessage = data.error;
    } catch (_) {}
    throw new Error(errMessage);
  }
  return res.json();
}

export const api = {
  async getGlobalStats(): Promise<UserStatsResponse> {
    const res = await fetch(`${API_BASE}/users/stats`);
    return handleResponse<UserStatsResponse>(res);
  },

  async getPublicPlayers(): Promise<{
    success: boolean;
    players: PublicPlayer[];
    totalCount: number;
    maxCapacity: number;
  }> {
    const res = await fetch(`${API_BASE}/players`);
    return handleResponse(res);
  },

  async getAllUsers(): Promise<{
    success: boolean;
    users: UserProfile[];
    deletedUserIds?: string[];
    totalUsers: number;
    maxCapacity: number;
    slotsRemaining: number;
  }> {
    const res = await fetch(`${API_BASE}/users`);
    return handleResponse(res);
  },

  async syncUsers(users: UserProfile[]): Promise<{
    success: boolean;
    users: UserProfile[];
    deletedUserIds?: string[];
    totalUsers: number;
    maxCapacity: number;
    slotsRemaining: number;
  }> {
    const res = await fetch(`${API_BASE}/users/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users }),
    });
    return handleResponse(res);
  },

  async getUserById(id: string): Promise<{ success: boolean; user: UserProfile }> {
    const res = await fetch(`${API_BASE}/users/${encodeURIComponent(id)}`);
    return handleResponse(res);
  },

  async registerUser(payload: {
    id?: string;
    name: string;
    role?: string;
    battingStyle?: string;
    bowlingStyle?: string;
  }): Promise<{
    success: boolean;
    user: UserProfile;
    deletedUserIds?: string[];
    totalUsers: number;
    slotsRemaining: number;
  }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async loginUser(name: string): Promise<{ success: boolean; user: UserProfile }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    return handleResponse(res);
  },

  async deleteUser(id: string): Promise<{
    success: boolean;
    message: string;
    deletedUserIds?: string[];
    totalUsers: number;
    slotsRemaining: number;
  }> {
    const res = await fetch(`${API_BASE}/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return handleResponse(res);
  },

  async updateUser(
    id: string,
    payload: Partial<UserProfile>
  ): Promise<{ success: boolean; user: UserProfile }> {
    const res = await fetch(`${API_BASE}/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async clearUserStats(id: string): Promise<{ success: boolean; user: UserProfile; message?: string }> {
    const res = await fetch(`${API_BASE}/users/${encodeURIComponent(id)}/clear-stats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return handleResponse(res);
  },

  async resetAllData(wipeUsers = false): Promise<{ success: boolean; message: string }> {
    const url = wipeUsers ? `${API_BASE}/admin/reset?wipeUsers=true` : `${API_BASE}/admin/reset`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wipeUsers }),
    });
    return handleResponse(res);
  },

  // Matches
  async getActiveMatches(): Promise<{ success: boolean; matches: Match[] }> {
    const res = await fetch(`${API_BASE}/matches/active`);
    return handleResponse(res);
  },

  async getMatchByIdOrCode(idOrCode: string): Promise<{ success: boolean; match: Match }> {
    const res = await fetch(`${API_BASE}/matches/${encodeURIComponent(idOrCode)}`);
    return handleResponse(res);
  },

  async createMatch(match: Match): Promise<{ success: boolean; match: Match }> {
    const res = await fetch(`${API_BASE}/matches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(match),
    });
    return handleResponse(res);
  },

  async updateMatch(id: string, match: Match): Promise<{ success: boolean; match: Match }> {
    const res = await fetch(`${API_BASE}/matches/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(match),
    });
    return handleResponse(res);
  },

  async deleteMatch(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/matches/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return handleResponse(res);
  },

  async deleteActiveMatch(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/matches/active/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return handleResponse(res);
  },

  async deleteHistoryMatch(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/matches/history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return handleResponse(res);
  },

  async getCompletedMatches(userId?: string): Promise<{ success: boolean; matches: Match[] }> {
    const url = userId
      ? `${API_BASE}/matches/history/all?userId=${encodeURIComponent(userId)}`
      : `${API_BASE}/matches/history/all`;
    const res = await fetch(url);
    return handleResponse(res);
  },
};
