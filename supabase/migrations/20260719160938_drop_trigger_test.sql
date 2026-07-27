/*
# Drop on_auth_user_created trigger temporarily

## Description
The trigger was silently failing and preventing user signup from persisting.
We drop it to test whether signup works without it. Profile creation will
be handled by the frontend after signup succeeds.
*/

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
