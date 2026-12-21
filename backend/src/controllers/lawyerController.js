const { prisma } = require('../utils/prisma');

// Public lawyer listings never include contact details (email, phone).
const PUBLIC_LAWYER_SELECT = {
  id: true,
  fullName: true,
  barCouncilNumber: true,
  specializations: true,
  experienceYears: true,
  consultationFee: true,
  languages: true,
  city: true,
  state: true,
  bio: true,
  rating: true,
  totalReviews: true,
  isVerified: true,
  isAvailable: true,
  user: { select: { id: true, isVerified: true } },
};

// GET /api/v1/lawyers
exports.listLawyers = async (req, res, next) => {
  try {
    const {
      city, state, specialization, language,
      minFee, maxFee,
      page = 1, limit = 10,
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      isVerified: true,
    };

    if (city) where.city = { contains: city, mode: 'insensitive' };
    if (state) where.state = { contains: state, mode: 'insensitive' };
    if (specialization) where.specializations = { has: specialization };
    if (language) where.languages = { has: language };
    if (minFee || maxFee) {
      where.consultationFee = {};
      if (minFee) where.consultationFee.gte = parseFloat(minFee);
      if (maxFee) where.consultationFee.lte = parseFloat(maxFee);
    }

    const [lawyers, total] = await Promise.all([
      prisma.lawyerProfile.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: [{ rating: 'desc' }, { totalReviews: 'desc' }],
        select: PUBLIC_LAWYER_SELECT,
      }),
      prisma.lawyerProfile.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        lawyers,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/lawyers/:id
exports.getLawyer = async (req, res, next) => {
  try {
    const lawyer = await prisma.lawyerProfile.findUnique({
      where: { id: req.params.id },
      select: PUBLIC_LAWYER_SELECT,
    });

    if (!lawyer) {
      return res.status(404).json({ success: false, message: 'Lawyer not found' });
    }

    res.json({ success: true, data: { lawyer } });
  } catch (error) {
    next(error);
  }
};