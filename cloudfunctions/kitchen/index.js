const cloud = require('wx-server-sdk');
const { handle } = require('./service');

// The SDK reads CLOUDBASE_APIKEY from the function configuration.
cloud.init({ env: process.env.TCB_ENV || process.env.SCF_NAMESPACE || cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  try {
    return await handle(cloud.database(), cloud.getWXContext(), event);
  } catch (err) {
    // Database messages can include query values or platform metadata.
    return { error: 'UNAVAILABLE' };
  }
};
