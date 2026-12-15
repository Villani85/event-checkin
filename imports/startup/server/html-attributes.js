// The page language for screen readers and the axe check (html-has-lang). Meteor builds
// the <html> tag itself, so the attribute is added on the server.
import { WebApp } from 'meteor/webapp';

export const setPageLanguage = () => {
  WebApp.addHtmlAttributeHook(() => ({ lang: 'en' }));
};
