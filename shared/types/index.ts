export interface Member {
    id: string;
    name: string;
    email: string;
    phone: string;
    passTypeId: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface PassType {
    id: string;
    name: string;
    duration: number; // in days
    price: number;
}

export interface Attendance {
    id: string;
    memberId: string;
    date: Date;
    status: 'present' | 'absent';
}

export interface Workout {
    id: string;
    name: string;
    description: string;
    duration: number; // in minutes
    trainerId: string;
}

export interface Trainer {
    id: string;
    name: string;
    expertise: string;
    experience: number; // in years
}

export interface Booking {
    id: string;
    memberId: string;
    workoutId: string;
    date: Date;
}