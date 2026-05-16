import { db } from '@/db';
import { users, user } from '@/db/schema';

async function main() {
    // Seed the user (singular) table for Better Auth and design references
    const sampleUserTable = [
        {
            id: 'user_1',
            name: 'Sarah Designer',
            email: 'sarah.designer@example.com',
            createdAt: new Date('2024-01-15T10:30:00'),
            updatedAt: new Date('2024-01-15T10:30:00'),
        },
        {
            id: 'user_2',
            name: 'John Home',
            email: 'john.home@example.com',
            createdAt: new Date('2024-02-20T14:45:00'),
            updatedAt: new Date('2024-02-20T14:45:00'),
        },
        {
            id: 'user_3',
            name: 'Emma Decor',
            email: 'emma.decor@example.com',
            createdAt: new Date('2024-03-10T09:15:00'),
            updatedAt: new Date('2024-03-10T09:15:00'),
        }
    ];

    await db.insert(user).values(sampleUserTable);
    console.log('✅ User table seeded');

    const sampleUsers = [
        {
            email: 'sarah.designer@example.com',
            password: '$2b$10$XYZ123abc456DEF789ghi012JKL345mno678PQR901stu234VWX567yza',
            name: 'Sarah Designer',
            createdAt: new Date('2024-01-15T10:30:00'),
            updatedAt: new Date('2024-01-15T10:30:00'),
        },
        {
            email: 'john.home@example.com',
            password: '$2b$10$ABC789def012GHI345jkl678MNO901pqr234STU567vwx890YZA123bcd',
            name: 'John Home',
            createdAt: new Date('2024-02-20T14:45:00'),
            updatedAt: new Date('2024-02-20T14:45:00'),
        },
        {
            email: 'emma.decor@example.com',
            password: '$2b$10$DEF456ghi789JKL012mno345PQR678stu901VWX234yza567BCD890efg',
            name: 'Emma Decor',
            createdAt: new Date('2024-03-10T09:15:00'),
            updatedAt: new Date('2024-03-10T09:15:00'),
        }
    ];

    await db.insert(users).values(sampleUsers);
    
    console.log('✅ Users seeder completed successfully');
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});