export interface Lead {
  _id: string;
  name: string;
  email: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Lost';
  source: 'Website' | 'Instagram' | 'Referral';
  createdBy: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  next?: { page: number; limit: number };
  prev?: { page: number; limit: number };
}

export interface LeadsResponse {
  success: boolean;
  count: number;
  total: number;
  pagination: PaginationMeta;
  data: Lead[];
}
