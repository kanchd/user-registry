module AuthenticationHelpers
  def auth_headers(account)
    { "Authorization" => "Bearer #{AccessToken.issue(account)}" }
  end
end
