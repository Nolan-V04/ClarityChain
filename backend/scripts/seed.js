const supabase = require('../src/config/supabase');
const logger = require('../src/utils/logger');

const seedData = async () => {
  try {
    logger.info('Starting database seeding...');

    // Create sample profiles
    const profiles = [
      {
        email: 'admin@example.com',
        full_name: 'Admin User',
        role: 'admin',
      },
      {
        email: 'donor1@example.com',
        full_name: 'John Doe',
        role: 'donor',
      },
      {
        email: 'donor2@example.com',
        full_name: 'Jane Smith',
        role: 'donor',
      },
      {
        email: 'requester1@example.com',
        full_name: 'Bob Johnson',
        role: 'requester',
      },
    ];

    logger.info('Inserting profiles...');
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .insert(profiles)
      .select();

    if (profilesError) throw profilesError;
    logger.info(`Created ${profilesData.length} profiles`);

    // Create sample funds
    const funds = [
      {
        owner_id: profilesData[0].id,
        name: 'Education Fund',
        description: 'Support education initiatives for underprivileged children',
        category: 'education',
        goal_amount: 10000,
        current_balance: 2500,
      },
      {
        owner_id: profilesData[0].id,
        name: 'Healthcare Fund',
        description: 'Provide medical assistance to those in need',
        category: 'healthcare',
        goal_amount: 15000,
        current_balance: 5000,
      },
      {
        owner_id: profilesData[0].id,
        name: 'Emergency Relief Fund',
        description: 'Emergency assistance for disaster victims',
        category: 'relief',
        goal_amount: 20000,
        current_balance: 8000,
      },
    ];

    logger.info('Inserting funds...');
    const { data: fundsData, error: fundsError } = await supabase
      .from('funds')
      .insert(funds)
      .select();

    if (fundsError) throw fundsError;
    logger.info(`Created ${fundsData.length} funds`);

    // Create sample donations
    const donations = [
      {
        fund_id: fundsData[0].id,
        donor_id: profilesData[1].id,
        amount: 500,
      },
      {
        fund_id: fundsData[0].id,
        donor_id: profilesData[2].id,
        amount: 1000,
      },
      {
        fund_id: fundsData[1].id,
        donor_id: profilesData[1].id,
        amount: 2000,
      },
      {
        fund_id: fundsData[1].id,
        donor_id: profilesData[2].id,
        amount: 3000,
      },
    ];

    logger.info('Inserting donations...');
    const { data: donationsData, error: donationsError } = await supabase
      .from('donations')
      .insert(donations)
      .select();

    if (donationsError) throw donationsError;
    logger.info(`Created ${donationsData.length} donations`);

    // Create sample requests
    const requests = [
      {
        fund_id: fundsData[0].id,
        requester_id: profilesData[3].id,
        title: 'School Supplies for Rural Students',
        description: 'Need funds to purchase books and materials for 50 students',
        requested_amount: 2000,
        status: 'pending',
      },
      {
        fund_id: fundsData[1].id,
        requester_id: profilesData[3].id,
        title: 'Medical Treatment for Emergency Patient',
        description: 'Patient needs urgent surgery support',
        requested_amount: 5000,
        status: 'pending',
      },
    ];

    logger.info('Inserting requests...');
    const { data: requestsData, error: requestsError } = await supabase
      .from('requests')
      .insert(requests)
      .select();

    if (requestsError) throw requestsError;
    logger.info(`Created ${requestsData.length} requests`);

    // Assign donors to requests for voting
    const assignedDonors = [
      { fund_id: fundsData[0].id, donor_id: profilesData[1].id },
      { fund_id: fundsData[0].id, donor_id: profilesData[2].id },
      { fund_id: fundsData[1].id, donor_id: profilesData[1].id },
      { fund_id: fundsData[1].id, donor_id: profilesData[2].id },
    ];

    logger.info('Assigning donors...');
    const { data: assignedData, error: assignedError } = await supabase
      .from('fund_assigned_donors')
      .insert(assignedDonors)
      .select();

    if (assignedError) throw assignedError;
    logger.info(`Assigned ${assignedData.length} donors`);

    logger.info('✅ Database seeding completed successfully!');
  } catch (error) {
    logger.error('❌ Error seeding database', { error: error.message });
    console.error(error);
    process.exit(1);
  }
};

seedData();
