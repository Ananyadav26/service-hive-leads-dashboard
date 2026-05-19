import { Request } from 'express';
export interface AuthRequest extends Request {
    user?: {
        id: string;
        role: string;
    };
}
//# sourceMappingURL=index.d.ts.map