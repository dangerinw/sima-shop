import handler from '../../api/fb-reviews.js';
import { wrapVercelHandler } from '../lib/adapter.mjs';

export default wrapVercelHandler(handler);

export const config = {
  path: '/api/fb-reviews'
};
