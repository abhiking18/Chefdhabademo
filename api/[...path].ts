import express from 'express';
import { createApiRouter } from '../server/app.ts';
import { securityHeadersMiddleware } from '../server/security.ts';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeadersMiddleware(true));

const apiRouter = createApiRouter();
app.use('/api', apiRouter);
app.use('/', apiRouter);

export default app;
