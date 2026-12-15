import { Meteor } from 'meteor/meteor';
import { loadInitialData } from '../infra/initial-data';
import { allowUnloadForSockJs } from '../imports/startup/server/permissions-policy';
import { createIndexes } from '../imports/startup/server/register-api';
import { setPageLanguage } from '../imports/startup/server/html-attributes';

Meteor.startup(async () => {
  // DON'T CHANGE THE NEXT LINE
  await loadInitialData();

  // YOU CAN DO WHATEVER YOU WANT HERE
  allowUnloadForSockJs();
  setPageLanguage();
  await createIndexes();
});
