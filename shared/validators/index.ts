export const validateMemberData = (data) => {
    const { name, email, membershipType } = data;
    if (!name || typeof name !== 'string') {
        return 'Invalid name';
    }
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
        return 'Invalid email';
    }
    if (!membershipType || typeof membershipType !== 'string') {
        return 'Invalid membership type';
    }
    return null;
};

export const validatePassTypeData = (data) => {
    const { type, price } = data;
    if (!type || typeof type !== 'string') {
        return 'Invalid pass type';
    }
    if (price === undefined || typeof price !== 'number') {
        return 'Invalid price';
    }
    return null;
};

export const validateAttendanceData = (data) => {
    const { memberId, date } = data;
    if (!memberId || typeof memberId !== 'string') {
        return 'Invalid member ID';
    }
    if (!date || isNaN(new Date(date).getTime())) {
        return 'Invalid date';
    }
    return null;
};

export const validateWorkoutData = (data) => {
    const { title, duration } = data;
    if (!title || typeof title !== 'string') {
        return 'Invalid workout title';
    }
    if (duration === undefined || typeof duration !== 'number') {
        return 'Invalid duration';
    }
    return null;
};

export const validateTrainerData = (data) => {
    const { name, expertise } = data;
    if (!name || typeof name !== 'string') {
        return 'Invalid trainer name';
    }
    if (!expertise || typeof expertise !== 'string') {
        return 'Invalid expertise';
    }
    return null;
};

export const validateBookingData = (data) => {
    const { memberId, classId } = data;
    if (!memberId || typeof memberId !== 'string') {
        return 'Invalid member ID';
    }
    if (!classId || typeof classId !== 'string') {
        return 'Invalid class ID';
    }
    return null;
};