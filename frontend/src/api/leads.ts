import api from './axios';
import { Lead, LeadsResponse } from '../types/lead';

export const getLeads = async (params: any = {}) => {
  const { data } = await api.get<LeadsResponse>('/leads', { params });
  return data;
};

export const getLead = async (id: string) => {
  const { data } = await api.get<{ success: boolean; data: Lead }>(`/leads/${id}`);
  return data;
};

export const createLead = async (leadData: Partial<Lead>) => {
  const { data } = await api.post<{ success: boolean; data: Lead }>('/leads', leadData);
  return data;
};

export const updateLead = async (id: string, leadData: Partial<Lead>) => {
  const { data } = await api.put<{ success: boolean; data: Lead }>(`/leads/${id}`, leadData);
  return data;
};

export const deleteLead = async (id: string) => {
  const { data } = await api.delete(`/leads/${id}`);
  return data;
};

export const downloadCSV = async (params: any = {}) => {
  const response = await api.get('/leads/export/csv', { params, responseType: 'blob' });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'leads.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
};
