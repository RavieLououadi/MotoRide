const rideService = require("../services/ride.service");

// ==========================================
// 1. CRÉER UNE COURSE
// ==========================================

async function createRide(req, res) {
  try {
    const { depart, destination } = req.body || {};

    if (!depart || !destination) {
      return res.status(400).json({
        message: "Veuillez fournir une adresse de départ et une destination."
      });
    }

    const id_client = req.user?.id_utilisateur;

    if (!id_client) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const ride = await rideService.createRide({
      id_client,
      depart,
      destination
    });

    return res.status(201).json({
      message: "Demande de course créée avec succès",
      ride
    });
  } catch (error) {
    if ([400, 404].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur création course :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 2. HISTORIQUE DES COURSES CLIENT
// ==========================================

async function getRideHistory(req, res) {
  try {
    const id_client = req.user?.id_utilisateur;

    if (!id_client) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const rides = await rideService.getRideHistory(id_client);

    return res.status(200).json({
      message: "Historique des courses récupéré avec succès",
      rides
    });
  } catch (error) {
    if ([400, 404].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur récupération historique :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 3. DÉTAILS ET SUIVI D'UNE COURSE
// ==========================================

async function getRideDetails(req, res) {
  try {
    const { id } = req.params;
    const id_client = req.user?.id_utilisateur;

    if (!id_client) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const ride = await rideService.getRideDetails(id, id_client);

    return res.status(200).json({
      message: "Détails de la course récupérés avec succès",
      ride
    });
  } catch (error) {
    if ([400, 404].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur récupération détails course :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 4. COURSES DISPONIBLES
// ==========================================

async function getAvailableRides(req, res) {
  try {
    const rides = await rideService.getAvailableRides();

    return res.status(200).json({
      message: "Courses disponibles récupérées avec succès",
      rides
    });
  } catch (error) {
    console.error("Erreur récupération courses disponibles :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 5. MES COURSES (CONDUCTEUR)
// ==========================================

async function getDriverRides(req, res) {
  try {
    const id_conducteur = req.user?.id_utilisateur;

    if (!id_conducteur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const rides = await rideService.getDriverRides(id_conducteur);

    return res.status(200).json({
      message: "Courses du conducteur récupérées avec succès",
      rides
    });
  } catch (error) {
    if ([400, 404].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur récupération courses conducteur :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 6. HISTORIQUE DES COURSES DU CONDUCTEUR
// ==========================================

async function getDriverRideHistory(req, res) {
  try {
    const id_conducteur = req.user?.id_utilisateur;

    if (!id_conducteur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const rides = await rideService.getDriverRideHistory(id_conducteur);

    return res.status(200).json({
      message: "Historique des courses du conducteur récupéré avec succès",
      rides
    });
  } catch (error) {
    if ([400, 404].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur récupération historique conducteur :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 7. ÉVALUATIONS REÇUES PAR LE CONDUCTEUR
// ==========================================

async function getDriverEvaluations(req, res) {
  try {
    const id_conducteur = req.user?.id_utilisateur;

    if (!id_conducteur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const evaluations = await rideService.getDriverEvaluations(
      id_conducteur
    );

    return res.status(200).json({
      message: "Évaluations du conducteur récupérées avec succès",
      evaluations
    });
  } catch (error) {
    if ([400, 404].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur récupération évaluations conducteur :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 8. REVENUS ET STATISTIQUES DU CONDUCTEUR
// ==========================================

async function getDriverStatistics(req, res) {
  try {
    const id_conducteur = req.user?.id_utilisateur;

    if (!id_conducteur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const statistics = await rideService.getDriverStatistics(
      id_conducteur
    );

    return res.status(200).json({
      message: "Revenus et statistiques récupérés avec succès",
      statistics
    });
  } catch (error) {
    if ([400, 404].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur récupération statistiques conducteur :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 9. ACCEPTER UNE COURSE
// ==========================================

async function acceptRide(req, res) {
  try {
    const { id } = req.params;
    const id_conducteur = req.user?.id_utilisateur;

    if (!id_conducteur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const ride = await rideService.acceptRide(id, id_conducteur);

    return res.status(200).json({
      message: "Course acceptée avec succès",
      ride
    });
  } catch (error) {
    if ([400, 403, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur acceptation course :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 10. REFUSER UNE COURSE
// ==========================================

async function refuseRide(req, res) {
  try {
    const { id } = req.params;
    const id_conducteur = req.user?.id_utilisateur;

    if (!id_conducteur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const ride = await rideService.refuseRide(id, id_conducteur);

    return res.status(200).json({
      message: "Course refusée avec succès",
      ride
    });
  } catch (error) {
    if ([400, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur refus course :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 11. DÉMARRER UNE COURSE
// ==========================================

async function startRide(req, res) {
  try {
    const { id } = req.params;
    const id_conducteur = req.user?.id_utilisateur;

    if (!id_conducteur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const ride = await rideService.startRide(id, id_conducteur);

    return res.status(200).json({
      message: "Course démarrée avec succès",
      ride
    });
  } catch (error) {
    if ([400, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur démarrage course :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 12. TERMINER UNE COURSE
// ==========================================

async function finishRide(req, res) {
  try {
    const { id } = req.params;
    const id_conducteur = req.user?.id_utilisateur;

    if (!id_conducteur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const ride = await rideService.finishRide(id, id_conducteur);

    return res.status(200).json({
      message: "Course terminée avec succès",
      ride
    });
  } catch (error) {
    if ([400, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur terminaison course :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 13. ANNULER UNE COURSE
// ==========================================

async function cancelRide(req, res) {
  try {
    const { id } = req.params;
    const id_client = req.user?.id_utilisateur;

    if (!id_client) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const ride = await rideService.cancelRide(id, id_client);

    return res.status(200).json({
      message: "Course annulée avec succès",
      ride
    });
  } catch (error) {
    if ([400, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur annulation course :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ==========================================
// 14. ÉVALUER UN CONDUCTEUR
// ==========================================

async function createEvaluation(req, res) {
  try {
    const { id } = req.params;
    const id_client = req.user?.id_utilisateur;

    if (!id_client) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const evaluation = await rideService.createEvaluation(
      id,
      id_client,
      req.body || {}
    );

    return res.status(201).json({
      message: "Évaluation enregistrée avec succès",
      evaluation
    });
  } catch (error) {
    if ([400, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error("Erreur création évaluation :", error);

    return res.status(500).json({
      message: "Erreur interne du serveur"
    });
  }
}

// ESTIMER UNE COURSE (distance, durée, tarif)
async function estimateRide(req, res) {
  try {
    const { depart, destination } = req.body || {};

    if (!depart || !destination) {
      return res.status(400).json({
        message: "Veuillez fournir une adresse de départ et une destination."
      });
    }

    const estimate = await rideService.estimateRide({ depart, destination });

    return res.status(200).json({ estimate });
  } catch (error) {
    if ([400, 404].includes(error.status)) {
      return res.status(error.status).json({ message: error.message });
    }

    console.error("Erreur estimation course :", error);

    return res.status(500).json({ message: "Erreur interne du serveur" });
  }
}

// POSITION DU CONDUCTEUR PENDANT LA COURSE
async function updateDriverPosition(req, res) {
  try {
    const id_conducteur = req.user?.id_utilisateur;

    if (!id_conducteur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    const position = await rideService.updateDriverPosition(
      req.params.id,
      id_conducteur,
      req.body
    );

    return res.status(200).json({ position });
  } catch (error) {
    if ([400, 404, 409].includes(error.status)) {
      return res.status(error.status).json({ message: error.message });
    }

    console.error("Erreur position conducteur :", error);

    return res.status(500).json({ message: "Erreur interne du serveur" });
  }
}

// ==========================================
// 15. EXPORT DU CONTRÔLEUR
// ==========================================

module.exports = {
  createRide,
  estimateRide,
  updateDriverPosition,
  getRideHistory,
  getRideDetails,
  getAvailableRides,
  getDriverRides,
  getDriverRideHistory,
  getDriverEvaluations,
  getDriverStatistics,
  acceptRide,
  refuseRide,
  startRide,
  finishRide,
  cancelRide,
  createEvaluation
};