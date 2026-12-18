import { defineMinitoolConfig } from 'xhs-minitool-vite-config';

// Only include the icon referenced from index.html. The platform artwork stays in source.
export default defineMinitoolConfig({ publicDir: false });
