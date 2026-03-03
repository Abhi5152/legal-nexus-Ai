-- Add explicit deny policies for user_roles table to prevent privilege escalation
-- This prevents any direct INSERT, UPDATE, or DELETE operations on user_roles
-- Roles should only be managed through the handle_new_user() SECURITY DEFINER trigger

-- Block all INSERT operations on user_roles (roles assigned via trigger only)
CREATE POLICY "Block direct role insertion"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (false);

-- Block all UPDATE operations on user_roles
CREATE POLICY "Block role modification"
  ON public.user_roles FOR UPDATE
  TO authenticated
  USING (false);

-- Block all DELETE operations on user_roles
CREATE POLICY "Block role deletion"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING (false);