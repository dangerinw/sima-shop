import handler from '../../api/china-search.js';
import { wrapVercelHandler } from '../lib/adapter.mjs';

export default wrapVercelHandler(handler);

export const config = {
  path: '/api/china-search'
};
