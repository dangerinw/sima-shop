import handler from '../../api/china-live-arrivals.js';
import { wrapVercelHandler } from '../lib/adapter.mjs';

export default wrapVercelHandler(handler);

export const config = {
  path: '/api/china-live-arrivals'
};
