// Meteor 3.3 bundles SockJS (socket-stream-client), which registers an `unload`
// listener. Chrome now blocks `unload` by default and logs a console error.
// Allow it for this origin only until Meteor ships a SockJS without `unload`.
import { WebApp } from 'meteor/webapp';

export const PERMISSIONS_POLICY = 'unload=(self)';

export const allowUnloadForSockJs = () => {
  WebApp.handlers.use((req, res, next) => {
    res.setHeader('Permissions-Policy', PERMISSIONS_POLICY);
    next();
  });
};
