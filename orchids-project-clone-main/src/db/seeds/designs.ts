import { db } from '@/db';
import { designs } from '@/db/schema';

async function main() {
    const sampleDesigns = [
        {
            userId: 'user_1',
            title: 'Cozy Modern Living Space',
            roomType: 'living_room',
            stylePreference: 'modern',
            originalImageUrl: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800',
            generatedImageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800',
            description: 'A warm and inviting modern living room with neutral tones and clean lines',
            isFavorite: true,
            createdAt: new Date('2024-01-15T10:30:00'),
            updatedAt: new Date('2024-01-15T10:30:00'),
        },
        {
            userId: 'user_2',
            title: 'Serene Minimalist Bedroom',
            roomType: 'bedroom',
            stylePreference: 'minimalist',
            originalImageUrl: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800',
            generatedImageUrl: 'https://images.unsplash.com/photo-1615529182904-14819c35db37?w=800',
            description: 'A peaceful minimalist bedroom retreat with simple furniture and soft lighting',
            isFavorite: false,
            createdAt: new Date('2024-02-10T14:45:00'),
            updatedAt: new Date('2024-02-10T14:45:00'),
        },
        {
            userId: 'user_3',
            title: 'Bright Scandinavian Kitchen',
            roomType: 'kitchen',
            stylePreference: 'scandinavian',
            originalImageUrl: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800',
            generatedImageUrl: 'https://images.unsplash.com/photo-1556912172-45b7abe8b7e1?w=800',
            description: 'A light and airy Scandinavian kitchen with natural wood elements and white surfaces',
            isFavorite: true,
            createdAt: new Date('2024-03-05T09:15:00'),
            updatedAt: new Date('2024-03-05T09:15:00'),
        }
    ];

    await db.insert(designs).values(sampleDesigns);
    
    console.log('✅ Designs seeder completed successfully');
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});