function getBirthDate(pet) {
  if (pet.birthDateHistory && pet.birthDateHistory.length > 0) {
    return pet.birthDateHistory[pet.birthDateHistory.length - 1].date;
  }
  return pet.currentBirthDate || null;
}

function getLatestWeight(pet) {
  if (pet.weightHistory && pet.weightHistory.length > 0) {
    return pet.weightHistory[pet.weightHistory.length - 1].weight;
  }
  return pet.currentWeight ?? null;
}

function calcAgeText(birthDate) {
  if (!birthDate) return '-';

  const today = new Date();
  const b = new Date(birthDate);

  if (b > today) return '-';

  let years = today.getFullYear() - b.getFullYear();
  let months = today.getMonth() - b.getMonth();

  if (today.getDate() < b.getDate()) months--;
  if (months < 0) {
    years--;
    months += 12;
  }

  if (years <= 0) return `${Math.max(months, 0)} เดือน`;
  return `${years} ปี ${Math.max(months, 0)} เดือน`;
}

module.exports = {
  getBirthDate,
  getLatestWeight,
  calcAgeText,
};
