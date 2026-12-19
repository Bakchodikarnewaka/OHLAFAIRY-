const isCld = (u: string) => u.includes('res.cloudinary.com') && u.includes('/upload/') && !/\/upload\/[a-z]{1,2}_/.test(u);
export const optimg = (u: string, w = 900) => (isCld(u) ? u.replace('/upload/', `/upload/f_auto,q_auto,w_${w}/`) : u);
export const videoPoster = (u: string) => (isCld(u) ? u.replace('/upload/', '/upload/so_0,f_jpg,q_auto,w_900/').replace(/\.[a-z0-9]+$/i, '.jpg') : '');
