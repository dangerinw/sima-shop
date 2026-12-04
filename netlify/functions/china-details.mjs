import handler from '../../api/china-details.js';
import { wrapVercelHandler } from '../lib/adapter.mjs';

export default wrapVercelHandler(handler);

export const config = {
  path: '/api/china-details'
};
