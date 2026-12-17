// One JSON file per namespace; `en` and `ur` must have the same keys.
import common from './common.json';
import auth from './auth.json';
import errors from './errors.json';
import nav from './nav.json';
import shell from './shell.json';
import hostel from './hostel.json';
import rooms from './rooms.json';
import residents from './residents.json';
import billing from './billing.json';
import imports from './imports.json';
import reports from './reports.json';
import staff from './staff.json';
import subscription from './subscription.json';
import admin from './admin.json';
import seatRequests from './seatRequests.json';

const messages = {
  common,
  auth,
  errors,
  nav,
  shell,
  hostel,
  rooms,
  residents,
  billing,
  imports,
  reports,
  staff,
  subscription,
  admin,
  seatRequests,
};

export default messages;
